// Job Opportunities Finder - Main Application

require([
  "esri/config",
  "esri/Map",
  "esri/views/MapView",
  "esri/Graphic",
  "esri/layers/GraphicsLayer",
  "esri/layers/FeatureLayer",
  "esri/widgets/BasemapGallery",
  "esri/widgets/Editor",
  "esri/widgets/Legend",
  "esri/widgets/Locate",
  "esri/widgets/Search"
], function(esriConfig, Map, MapView, Graphic, GraphicsLayer, FeatureLayer, BasemapGallery, Editor, Legend, Locate, Search) {
  
  // Configuration
  esriConfig.apiKey = CONFIG.apiKey;
  
  // Create map
  const map = new Map({
    basemap: CONFIG.defaultBasemap
  });

  const view = new MapView({
    map: map,
    center: CONFIG.mapCenter,
    zoom: CONFIG.defaultZoom,
    container: "viewDiv"
  });

  // Graphics layer for custom annotations
  const graphicsLayer = new GraphicsLayer();
  map.add(graphicsLayer);

  // Jobs layer
  const jobsPopupTemplate = {
    title: "{JobTitle}",
    content: `
      <b>Company:</b> {CompanyName}<br>
      <b>Job Title:</b> {JobTitle}<br>
      <b>Location:</b> {City}, {State}<br>
      <b>Salary:</b> {Salary}<br>
      <b>Job Type:</b> {JobType}
    `
  };

  const jobsLayer = new FeatureLayer({
    url: CONFIG.jobsServiceUrl,
    popupTemplate: jobsPopupTemplate,
    outFields: ["*"],
    renderer: {
      type: "simple",
      symbol: {
        type: "simple-marker",
        style: "circle",
        color: [0, 122, 194, 0.8],
        size: 10,
        outline: {
          color: [255, 255, 255],
          width: 2
        }
      }
    },
    title: "Available Jobs"
  });

  map.add(jobsLayer);

  // Setup widgets and filters when view is ready
  view.when(function() {
    
    // Basemap Gallery
    const basemapGallery = new BasemapGallery({
      view: view,
      container: document.createElement("div")
    });
    basemapGallery.container.style.width = "300px";
    basemapGallery.container.style.height = "200px";
    view.ui.add(basemapGallery, { position: "top-right" });

    // Editor
    const editor = new Editor({
      view: view,
      layerInfos: [{
        layer: graphicsLayer,
        formTemplate: {
          elements: [
            { type: "field", fieldName: "Name", label: "Point Name" },
            { type: "field", fieldName: "Description", label: "Description" }
          ]
        }
      }]
    });
    view.ui.add(editor, { position: "bottom-right" });

    // Legend
    const legend = new Legend({ view: view });
    view.ui.add(legend, "bottom-left");

    // Locate
    const locateWidget = new Locate({ view: view });
    view.ui.add(locateWidget, { position: "top-left" });

    // Search
    const searchWidget = new Search({ view: view });
    view.ui.add(searchWidget, { position: "top-left", index: 0 });

    // Setup filters
    populateFilters();
    setupFilterListeners();
    updateFeaturesList();
    
    // Setup search box
    const searchBox = document.getElementById('search-jobs');
    searchBox.addEventListener('input', function() {
      filterJobsList(this.value.toLowerCase());
    });
  });

  // Function to filter jobs list by search term
  function filterJobsList(searchTerm) {
    const featureItems = document.querySelectorAll('.feature-item');
    let visibleCount = 0;
    
    featureItems.forEach(function(item) {
      const title = item.querySelector('.feature-title').textContent.toLowerCase();
      const details = item.querySelector('.feature-details').textContent.toLowerCase();
      
      if (title.includes(searchTerm) || details.includes(searchTerm)) {
        item.style.display = 'block';
        visibleCount++;
      } else {
        item.style.display = 'none';
      }
    });
    
    document.getElementById('feature-count').textContent = visibleCount;
  }

  // Function to update features list
  function updateFeaturesList() {
    const featuresList = document.getElementById('features-list');
    const featureCount = document.getElementById('feature-count');
    
    // Query features based on current filter
    const query = jobsLayer.createQuery();
    query.where = jobsLayer.definitionExpression || "1=1";
    query.outFields = ["JobTitle", "CompanyName", "City", "State", "Salary", "JobType", "OBJECTID"];
    query.returnGeometry = true;
    query.orderByFields = ["JobTitle"];
    
    jobsLayer.queryFeatures(query).then(function(result) {
      featureCount.textContent = result.features.length;
      
      if (result.features.length === 0) {
        featuresList.innerHTML = '<p class="no-results">No jobs found matching filters</p>';
        return;
      }
      
      // Build list HTML
      let html = '';
      result.features.forEach(function(feature) {
        const attrs = feature.attributes;
        const salary = attrs.Salary ? '$' + (attrs.Salary / 1000).toFixed(0) + 'k' : 'N/A';
        
        html += `
          <div class="feature-item" data-objectid="${attrs.OBJECTID}">
            <div class="feature-title">${attrs.JobTitle || 'N/A'}</div>
            <div class="feature-details">
              <strong>${attrs.CompanyName || 'N/A'}</strong><br>
              ${attrs.City || 'N/A'}, ${attrs.State || 'N/A'}<br>
              ${attrs.JobType || 'N/A'} • ${salary}
            </div>
          </div>
        `;
      });
      
      featuresList.innerHTML = html;
      
      // Add click handlers to zoom to features
      const featureItems = featuresList.querySelectorAll('.feature-item');
      featureItems.forEach(function(item) {
        item.addEventListener('click', function() {
          const objectId = parseInt(this.getAttribute('data-objectid'));
          const feature = result.features.find(f => f.attributes.OBJECTID === objectId);
          
          if (feature && feature.geometry) {
            view.goTo({
              target: feature.geometry,
              zoom: 12
            }).then(function() {
              view.popup.open({
                features: [feature],
                location: feature.geometry
              });
            });
          }
        });
      });
    }).catch(function(error) {
      console.error("Error querying features:", error);
      featuresList.innerHTML = '<p class="error-message">Error loading jobs</p>';
    });
  }

  // Populate state filter from data
  function populateFilters() {
    const stateQuery = jobsLayer.createQuery();
    stateQuery.where = "1=1";
    stateQuery.outFields = ["State"];
    stateQuery.returnDistinctValues = true;
    stateQuery.returnGeometry = false;

    jobsLayer.queryFeatures(stateQuery).then(function(results) {
      const stateFilter = document.getElementById('state-filter');
      const states = new Set();
      
      results.features.forEach(function(feature) {
        if (feature.attributes.State) {
          states.add(feature.attributes.State);
        }
      });
      
      Array.from(states).sort().forEach(function(state) {
        const option = document.createElement('option');
        option.value = state;
        option.textContent = state;
        stateFilter.appendChild(option);
      });
    }).catch(function(error) {
      console.error("Error populating state filter:", error);
    });
  }

  // Setup filter event listeners
  function setupFilterListeners() {
    const stateFilter = document.getElementById('state-filter');
    const jobTypeFilter = document.getElementById('job-type-filter');
    const salaryFilter = document.getElementById('salary-filter');
    const salaryMinDisplay = document.getElementById('salary-min-display');
    const clearFiltersBtn = document.getElementById('clear-filters');

    // Update salary display
    salaryFilter.addEventListener('input', function() {
      const value = parseInt(this.value);
      salaryMinDisplay.textContent = '$' + (value / 1000) + 'k+';
    });

    // Apply filters
    function applyFilters() {
      const selectedState = stateFilter.value;
      const selectedJobType = jobTypeFilter.value;
      const minSalary = parseInt(salaryFilter.value);
      
      let whereClause = [];
      
      if (selectedState) {
        whereClause.push("State = '" + selectedState + "'");
      }
      
      if (selectedJobType) {
        whereClause.push("JobType = '" + selectedJobType + "'");
      }
      
      // Only apply salary filter if user moved the slider
      if (minSalary > CONFIG.salaryRange.default) {
        whereClause.push("Salary >= " + minSalary);
      }
      
      jobsLayer.definitionExpression = whereClause.length > 0 ? whereClause.join(" AND ") : "1=1";
      
      // Update the features list
      updateFeaturesList();
    }

    // Attach listeners
    stateFilter.addEventListener('change', applyFilters);
    jobTypeFilter.addEventListener('change', applyFilters);
    salaryFilter.addEventListener('change', applyFilters);

    // Clear filters
    clearFiltersBtn.addEventListener('click', function() {
      stateFilter.value = '';
      jobTypeFilter.value = '';
      salaryFilter.value = CONFIG.salaryRange.default.toString();
      salaryMinDisplay.textContent = '$' + (CONFIG.salaryRange.default / 1000) + 'k';
      jobsLayer.definitionExpression = "1=1";
      updateFeaturesList();
    });
  }

});
