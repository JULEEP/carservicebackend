import Car from "../Models/Car.js";
import Banner from "../Models/Banner.js";
import cloudinary from "../config/cloudinary.js";
import User from "../Models/User.js";
import Booking from "../Models/Booking.js";
import moment from 'moment'
// Add a new car



export const addCar = async (req, res) => {
  try {
    const {
      carName,
      model,
      year,
      pricePerHour,
      pricePerDay,
      delayPerHour,
      delayPerDay,
      extendedPrice,
      type,
      description,
      location,
      carType,
      fuel,
      seats,
      vehicleNumber,
      branchName,
      branchLat,
      branchLng,
      availability = [],
    } = req.body;

    // ✅ Validate branch info
    if (!branchName || !branchLat || !branchLng) {
      return res.status(400).json({ message: 'Branch name, latitude, and longitude are required' });
    }

    // ✅ 1. Upload car images (if any)
    let carImageUrls = [];

    if (req.files && req.files.carImage) {
      const images = Array.isArray(req.files.carImage)
        ? req.files.carImage
        : [req.files.carImage];

      const uploadedImages = await Promise.all(
        images.map((img) =>
          cloudinary.uploader.upload(img.tempFilePath, { folder: 'cars' })
        )
      );

      carImageUrls = uploadedImages.map(img => img.secure_url);
    } else if (req.body.carImage) {
      if (typeof req.body.carImage === 'string') {
        carImageUrls = [req.body.carImage];
      } else if (Array.isArray(req.body.carImage)) {
        carImageUrls = req.body.carImage;
      }
    }

    // ✅ 1.5 Upload car documents (if any)
    let carDocUrls = [];

    if (req.files && req.files.carDocs) {
      const docs = Array.isArray(req.files.carDocs)
        ? req.files.carDocs
        : [req.files.carDocs];

      const uploadedDocs = await Promise.all(
        docs.map((doc) =>
          cloudinary.uploader.upload(doc.tempFilePath, {
            folder: 'car-docs',
            resource_type: 'auto' // handles PDFs, images, etc.
          })
        )
      );

      carDocUrls = uploadedDocs.map(doc => doc.secure_url);
    } else if (req.body.carDocs) {
      if (typeof req.body.carDocs === 'string') {
        carDocUrls = [req.body.carDocs];
      } else if (Array.isArray(req.body.carDocs)) {
        carDocUrls = req.body.carDocs;
      }
    }

    // ✅ 2. Parse extended price
    let parsedExtendedPrice = extendedPrice;
    if (typeof extendedPrice === 'string') {
      try {
        parsedExtendedPrice = JSON.parse(extendedPrice);
      } catch (err) {
        return res.status(400).json({ message: 'Invalid extendedPrice JSON format' });
      }
    }

    // ✅ 3. Parse availability
    let parsedAvailability = availability;
    if (typeof availability === 'string') {
      try {
        parsedAvailability = JSON.parse(availability);
      } catch (err) {
        return res.status(400).json({ message: 'Invalid availability JSON format' });
      }
    }

    if (!Array.isArray(parsedAvailability)) {
      return res.status(400).json({ message: 'Availability must be an array' });
    }

    parsedAvailability = parsedAvailability.map(entry => {
      if (!entry.date || !Array.isArray(entry.timeSlots)) {
        throw new Error('Each availability entry must have a valid "date" and "timeSlots"');
      }

      const d = new Date(entry.date);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const formattedDate = `${yyyy}/${mm}/${dd}`;

      const timeFormat = /^\d{2}:\d{2}$/;
      for (const t of entry.timeSlots) {
        if (!timeFormat.test(t)) {
          throw new Error(`Invalid time format: ${t}`);
        }
      }

      return {
        ...entry,
        date: formattedDate,
      };
    });

    // ✅ 4. Create Car document
    const newCar = new Car({
      carName,
      model,
      year,
      pricePerHour,
      pricePerDay,
      delayPerHour,
      delayPerDay,
      extendedPrice: parsedExtendedPrice,
      description,
      carImage: carImageUrls,
      carDocs: carDocUrls, // ✅ add carDocs URLs here
      location,
      carType,
      fuel,
      type,
      seats,
      vehicleNumber,
      availability: parsedAvailability,
      status: 'active',
      branch: {
        name: branchName,
        location: {
          type: 'Point',
          coordinates: [parseFloat(branchLng), parseFloat(branchLat)],
        },
      },
    });

    const savedCar = await newCar.save();

    return res.status(201).json({
      message: 'Car added successfully!',
      car: savedCar,
    });

  } catch (err) {
    console.error('Error in addCar:', err);
    return res.status(500).json({ message: 'Error adding car', error: err.message });
  }
};

export const getAllCars = async (req, res) => {
  try {
    const { start, end, time, type, fuel, seats, location } = req.query;

    // Date format validation YYYY/MM/DD
    const dateRegex = /^\d{4}\/\d{2}\/\d{2}$/;
    if ((start && !dateRegex.test(start)) || (end && !dateRegex.test(end))) {
      return res.status(400).json({ message: 'Date must be in YYYY/MM/DD format' });
    }

    // Date range array creation
    let dateRange = [];
    if (start && end) {
      const current = new Date(start.replace(/\//g, '-'));
      const endDate = new Date(end.replace(/\//g, '-'));

      while (current <= endDate) {
        const yyyy = current.getFullYear();
        const mm = String(current.getMonth() + 1).padStart(2, '0');
        const dd = String(current.getDate()).padStart(2, '0');
        dateRange.push(`${yyyy}/${mm}/${dd}`);
        current.setDate(current.getDate() + 1);
      }
    }

    // Time slots array and validation
    let timeSlots = [];
    if (time) {
      timeSlots = time.split(',').map(t => t.trim());
      const timeRegex = /^\d{2}:\d{2}$/;
      for (const t of timeSlots) {
        if (!timeRegex.test(t)) {
          return res.status(400).json({ message: `Invalid time format: ${t}` });
        }
      }
    }

    // Base filter (no status restriction)
    const filter = {};

    // Apply filters for availability
    if (dateRange.length && timeSlots.length) {
      filter.$and = [
        { 'availability.date': { $in: dateRange } },
        { 'availability.timeSlots': { $in: timeSlots } }
      ];
    } else if (dateRange.length) {
      filter['availability.date'] = { $in: dateRange };
    } else if (timeSlots.length) {
      filter['availability.timeSlots'] = { $in: timeSlots };
    }

    // Other filters
    if (type) filter.type = type;
    if (fuel) filter.fuel = fuel;
    if (seats) filter.seats = parseInt(seats);
    if (location) filter.location = new RegExp(location, 'i');

    // Query database
    const cars = await Car.find(filter);

    if (!cars.length) {
      return res.status(404).json({ message: 'No cars found with the provided filters' });
    }

    return res.status(200).json({
      total: cars.length,
      cars,
    });
  } catch (err) {
    console.error('Error in getAllCars:', err);
    return res.status(500).json({ message: 'Error fetching cars', error: err.message });
  }
};




export const AllCars = async (req, res) => {
  try {
    const {
      userId,
      type,
      fuel,
      seats,
      rentalStartDate,
      rentalEndDate,
      from,
      to,
      lat,
      lng
    } = req.query;

    const baseFilter = { status: 'active' };
    if (type) baseFilter.type = type;
    if (fuel) baseFilter.fuel = fuel;
    if (seats) baseFilter.seats = parseInt(seats);

    let cars = [];
    let isGuest = false;
    let coordinates = null;

    // 🌍 Determine coordinates: from user or lat/lng
    if (userId) {
      const user = await User.findById(userId);
      if (user && user.location?.coordinates?.length === 2) {
        coordinates = user.location.coordinates;
        console.log('📍 User coordinates found:', coordinates);
      }
    }

    if (!coordinates && lat && lng) {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);

      if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
        coordinates = [parsedLng, parsedLat]; // GeoJSON: [lng, lat]
        isGuest = true;
        console.log('📍 Guest coordinates:', coordinates);
      }
    }

    // 📅 Default rental date/time handling
    const defaultStartDate = moment().format('YYYY-MM-DD');
    const defaultEndDate = moment().add(1, 'day').format('YYYY-MM-DD');
    const defaultFrom = '09:00 AM';
    const defaultTo = '11:00 PM';

    const userRentalStartDate = rentalStartDate || defaultStartDate;
    const userRentalEndDate = rentalEndDate || defaultEndDate;
    const userFrom = from || defaultFrom;
    const userTo = to || defaultTo;

    console.log('📅 Search dates:', {
      start: userRentalStartDate,
      end: userRentalEndDate,
      from: userFrom,
      to: userTo
    });

    // 🚫 Function to check if car is booked for the requested dates
    const isCarBookedForDates = (car, startDate, endDate, fromTime, toTime) => {
      if (!car.bookedStatus || !Array.isArray(car.bookedStatus) || car.bookedStatus.length === 0) {
        return false;
      }

      const requestedStart = moment(`${startDate} ${fromTime}`, 'YYYY-MM-DD hh:mm A');
      const requestedEnd = moment(`${endDate} ${toTime}`, 'YYYY-MM-DD hh:mm A');

      for (const bookedSlot of car.bookedStatus) {
        // Extract dates from booked status string
        const bookedMatch = bookedSlot.match(/Booked from (\d{2} \w{3} \d{4}) \(([^)]+)\) to (\d{2} \w{3} \d{4}) \(([^)]+)\)/);
        
        if (bookedMatch) {
          const bookedStartDate = bookedMatch[1]; // "03 Sep 2025"
          const bookedStartTime = bookedMatch[2]; // "1:13 PM"
          const bookedEndDate = bookedMatch[3]; // "04 Sep 2025"
          const bookedEndTime = bookedMatch[4]; // "1:13 PM"

          const bookedStart = moment(`${bookedStartDate} ${bookedStartTime}`, 'DD MMM YYYY h:mm A');
          const bookedEnd = moment(`${bookedEndDate} ${bookedEndTime}`, 'DD MMM YYYY h:mm A');

          // Check for overlap
          const hasOverlap = 
            (requestedStart.isBefore(bookedEnd) && requestedEnd.isAfter(bookedStart)) ||
            (requestedStart.isSame(bookedStart) && requestedEnd.isSame(bookedEnd));

          if (hasOverlap) {
            console.log(`🚫 Car ${car._id} is booked during requested time`);
            return true;
          }
        }
      }

      return false;
    };

    if (coordinates) {
      try {
        // Step 1: Pehle location-based cars dekho (5km radius mein)
        const carsWithLocation = await Car.aggregate([
          {
            $geoNear: {
              near: { type: "Point", coordinates },
              distanceField: "distance",
              maxDistance: 5000, // 5km radius
              spherical: true,
            }
          },
          { 
            $match: baseFilter
          },
          {
            $addFields: {
              isNearby: true // Mark as nearby car
            }
          },
          {
            $limit: 50
          }
        ]);

        console.log(`📍 Nearby cars found (5km): ${carsWithLocation.length}`);

        // Step 2: Saari default cars bhi lelo
        const allDefaultCars = await Car.find(baseFilter).limit(50);
        console.log(`🚗 All default cars found: ${allDefaultCars.length}`);

        // Step 3: Combine karo - nearby cars pehle, phir baaki cars
        const nearbyCarIds = new Set(carsWithLocation.map(car => car._id.toString()));
        
        const otherCars = allDefaultCars.filter(car => 
          !nearbyCarIds.has(car._id.toString())
        );

        // Final cars array: nearby cars first, then other cars
        const allCars = [...carsWithLocation, ...otherCars];
        
        // Step 4: Filter out booked cars for requested dates
        cars = allCars.filter(car => 
          !isCarBookedForDates(car, userRentalStartDate, userRentalEndDate, userFrom, userTo)
        );

        console.log(`✅ Final combined cars: ${cars.length} (Nearby: ${carsWithLocation.length}, Others: ${otherCars.length}, After booking filter: ${cars.length})`);

      } catch (geoError) {
        console.error('❌ Geo query error:', geoError);
        // Fallback: Simple find karo
        const allCars = await Car.find(baseFilter).limit(50);
        // Filter out booked cars
        cars = allCars.filter(car => 
          !isCarBookedForDates(car, userRentalStartDate, userRentalEndDate, userFrom, userTo)
        );
        console.log(`🔄 Fallback cars: ${allCars.length}, After booking filter: ${cars.length}`);
      }
    } else {
      // Step 4: Agar coordinates nahi hain, toh direct all default cars
      console.log('📍 No coordinates, fetching all default cars...');

      // Fetch 3-4 default cars without any filter or location
      const fallbackCars = await Car.find({ status: 'active' }).limit(4); // Fetch 4 default cars

      // No need to apply other filters because we're showing fallback cars
      cars = fallbackCars;

      console.log(`🚗 Default cars found: ${fallbackCars.length}`);
    }

    // Final check: Agar koi car nahi mila toh empty array bhejo
    if (cars.length === 0) {
      console.log('❌ No available cars found after applying all filters');
      cars = [];
    }

    console.log(`🎯 Final total cars to show: ${cars.length}`);

    return res.status(200).json({
      message: 'Available cars fetched successfully',
      isGuest,
      cars: cars
    });

  } catch (error) {
    console.error('❌ Error fetching available cars:', error);
    return res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
};

export const getCarsNearUser = async (req, res) => {
  try {
    const { userId, maxDistance = 5000 /* in meters */, type, fuel, seats } = req.query;

    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }

    const user = await User.findById(userId);

    if (!user || !user.location || !user.location.coordinates) {
      return res.status(404).json({ message: 'User or user location not found' });
    }

    const userCoords = user.location.coordinates; // [lng, lat]

    const filter = {
      status: 'active',
      runningStatus: { $ne: 'Booked' },
      'branch.location': {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: userCoords,
          },
          $maxDistance: parseInt(maxDistance),
        },
      },
    };

    if (type) filter.type = type;
    if (fuel) filter.fuel = fuel;
    if (seats) filter.seats = seats;

    const cars = await Car.find(filter);

    if (!cars.length) {
      return res.status(404).json({ message: 'No cars found near your location' });
    }

    res.status(200).json({ total: cars.length, cars });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching cars', error: error.message });
  }
};







// Get a car by ID
export const getCarById = async (req, res) => {
  try {
    const car = await Car.findById(req.params.carId);
    if (!car) {
      return res.status(404).json({ message: 'Car not found' });
    }
    return res.status(200).json(car);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error fetching car' });
  }
};

export const updateCar = async (req, res) => {
  try {
    const { carId } = req.params;
    if (!carId) return res.status(400).json({ message: 'Car ID is required' });

    const {
      carName,
      model,
      year,
      pricePerHour,
      pricePerDay,
      delayPerHour,
      delayPerDay,
      extendedPrice,
      vehicleNumber,
      type,
      description,
      location,
      carType,
      fuel,
      seats,
      availability = [],
      status,
      branchName,
      branchLat,
      branchLng,
    } = req.body;

    // ✅ 1. Validate branch info
    if (!branchName || !branchLat || !branchLng) {
      return res.status(400).json({ message: 'Branch name, latitude, and longitude are required' });
    }

    // ✅ 2. Upload new car images if provided
    let carImageUrls = [];
    if (req.files && req.files.carImage) {
      const images = Array.isArray(req.files.carImage)
        ? req.files.carImage
        : [req.files.carImage];

      const uploadedImages = await Promise.all(
        images.map((img) =>
          cloudinary.uploader.upload(img.tempFilePath, { folder: 'cars' })
        )
      );

      carImageUrls = uploadedImages.map(img => img.secure_url);
    } else if (req.body.carImage) {
      if (typeof req.body.carImage === 'string') {
        carImageUrls = [req.body.carImage];
      } else if (Array.isArray(req.body.carImage)) {
        carImageUrls = req.body.carImage;
      }
    }

    // ✅ 2.5 Upload new car documents if provided
    let carDocUrls = [];
    if (req.files && req.files.carDocs) {
      const docs = Array.isArray(req.files.carDocs)
        ? req.files.carDocs
        : [req.files.carDocs];

      const uploadedDocs = await Promise.all(
        docs.map((doc) =>
          cloudinary.uploader.upload(doc.tempFilePath, {
            folder: 'car-docs',
            resource_type: 'auto', // allow PDF, image, etc.
          })
        )
      );

      carDocUrls = uploadedDocs.map(doc => doc.secure_url);
    } else if (req.body.carDocs) {
      if (typeof req.body.carDocs === 'string') {
        carDocUrls = [req.body.carDocs];
      } else if (Array.isArray(req.body.carDocs)) {
        carDocUrls = req.body.carDocs;
      }
    }

    // ✅ 3. Parse availability (same logic as in addCar)
    let parsedAvailability = availability;
    if (typeof availability === 'string') {
      try {
        parsedAvailability = JSON.parse(availability);
      } catch (err) {
        return res.status(400).json({ message: 'Invalid availability JSON format' });
      }
    }

    if (!Array.isArray(parsedAvailability)) {
      return res.status(400).json({ message: 'Availability must be an array' });
    }

    parsedAvailability = parsedAvailability.map(entry => {
      if (!entry.date || !Array.isArray(entry.timeSlots)) {
        throw new Error('Each availability entry must have a valid "date" and "timeSlots"');
      }

      const d = new Date(entry.date);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const formattedDate = `${yyyy}/${mm}/${dd}`;

      const timeFormat = /^\d{2}:\d{2}$/;
      for (const t of entry.timeSlots) {
        if (!timeFormat.test(t)) {
          throw new Error(`Invalid time format: ${t}`);
        }
      }

      return {
        ...entry,
        date: formattedDate,
      };
    });

    // ✅ 4. Parse extended price (same logic as in addCar)
    let parsedExtendedPrice = extendedPrice;
    if (typeof extendedPrice === 'string') {
      try {
        parsedExtendedPrice = JSON.parse(extendedPrice);
      } catch (err) {
        return res.status(400).json({ message: 'Invalid extendedPrice JSON format' });
      }
    }

    // ✅ 5. Prepare fields to update
    const updatedFields = {
      carName,
      model,
      year,
      pricePerHour,
      pricePerDay,
      delayPerHour,
      delayPerDay,
      extendedPrice: parsedExtendedPrice,
      vehicleNumber,
      description,
      location,
      carType,
      fuel,
      type,
      seats,
      availability: parsedAvailability,
      status: status || 'active',
      branch: {
        name: branchName,
        location: {
          type: 'Point',
          coordinates: [parseFloat(branchLng), parseFloat(branchLat)],
        },
      },
    };

    // Update images and documents only if new files are provided
    if (carImageUrls.length > 0) {
      updatedFields.carImage = carImageUrls;
    }

    if (carDocUrls.length > 0) {
      updatedFields.carDocs = carDocUrls;
    }

    // ✅ 6. Update the car in the database
    const updatedCar = await Car.findByIdAndUpdate(
      carId,
      updatedFields,
      { new: true, runValidators: true }
    );

    if (!updatedCar) {
      return res.status(404).json({ message: 'Car not found' });
    }

    return res.status(200).json({
      message: 'Car updated successfully!',
      car: updatedCar,
    });
  } catch (err) {
    console.error('Error in updateCar:', err);
    return res.status(500).json({ message: 'Error updating car', error: err.message });
  }
};

// Delete a car by ID
export const deleteCar = async (req, res) => {
 try {
    const { carId } = req.params;
    if (!carId) return res.status(400).json({ message: 'Car ID is required' });

    const deletedCar = await Car.findByIdAndDelete(carId);

    if (!deletedCar) {
      return res.status(404).json({ message: 'Car not found' });
    }

    return res.status(200).json({
      message: 'Car deleted successfully!',
      car: deletedCar,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error deleting car', error: err.message });
  }
};


export const createDeposit = async (req, res) => {
  try {
    const { userId, bookingId } = req.params;
    const { deposit } = req.body;  // deposit as string

    if (!deposit || typeof deposit !== 'string' || deposit.trim() === '') {
      return res.status(400).json({ message: 'Please provide a valid deposit string' });
    }

    // Find booking matching user and bookingId
    const booking = await Booking.findOne({ _id: bookingId, userId });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found for this user' });
    }

    // Update deposit as string
    booking.deposit = deposit.trim();

    await booking.save();

    return res.status(200).json({
      message: 'Deposit information updated successfully',
      deposit: booking.deposit,
      bookingId: booking._id,
    });
  } catch (error) {
    console.error('Error updating deposit:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};


export const createBanner = async (req, res) => {
  try {

    // Ensure images is always an array
    const images = Array.isArray(req.files.images) ? req.files.images : [req.files.images];

    // Upload each image using the same cloudinary method as createProfile
    const uploadedImages = await Promise.all(
      images.map((img) =>
        cloudinary.uploader.upload(img.tempFilePath, {
          folder: 'banners',
        })
      )
    );

    // Extract URLs
    const imageUrls = uploadedImages.map((img) => img.secure_url);

    // Save to DB
    const banner = new Banner({ images: imageUrls });
    await banner.save();

    return res.status(201).json({
      message: 'Banner created successfully!',
      banner,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};


export const updateBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;
    if (!bannerId) return res.status(400).json({ message: 'Banner ID is required' });

    let imageUrls = [];

    if (req.files && req.files.images) {
      const images = Array.isArray(req.files.images) ? req.files.images : [req.files.images];

      const uploadedImages = await Promise.all(
        images.map((img) =>
          cloudinary.uploader.upload(img.tempFilePath, {
            folder: 'banners',
          })
        )
      );

      imageUrls = uploadedImages.map((img) => img.secure_url);
    } else if (req.body.images) {
      if (typeof req.body.images === 'string') {
        imageUrls = [req.body.images];
      } else if (Array.isArray(req.body.images)) {
        imageUrls = req.body.images;
      }
    }

    const updatedBanner = await Banner.findByIdAndUpdate(
      bannerId,
      { images: imageUrls.length > 0 ? imageUrls : undefined },
      { new: true, runValidators: true }
    );

    if (!updatedBanner) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    return res.status(200).json({
      message: 'Banner updated successfully!',
      banner: updatedBanner,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error updating banner', error: error.message });
  }
};



export const deleteBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;
    if (!bannerId) return res.status(400).json({ message: 'Banner ID is required' });

    const deletedBanner = await Banner.findByIdAndDelete(bannerId);

    if (!deletedBanner) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    return res.status(200).json({
      message: 'Banner deleted successfully!',
      banner: deletedBanner,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error deleting banner', error: error.message });
  }
};




export const getBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ createdAt: -1 });

    return res.status(200).json({
      message: 'Banners fetched successfully!',
      banners,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Failed to fetch banners',
      error: error.message,
    });
  }
};

